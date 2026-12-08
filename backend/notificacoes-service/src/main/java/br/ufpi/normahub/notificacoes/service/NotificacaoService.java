package br.ufpi.normahub.notificacoes.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.ufpi.normahub.notificacoes.client.UsuariosClient;
import br.ufpi.normahub.notificacoes.config.UsuarioAutenticado;
import br.ufpi.normahub.notificacoes.dto.*;
import br.ufpi.normahub.notificacoes.entity.*;
import br.ufpi.normahub.notificacoes.enums.*;
import br.ufpi.normahub.notificacoes.exception.ApiException;
import br.ufpi.normahub.notificacoes.repository.*;
import feign.FeignException;

@Service
public class NotificacaoService {

    private final NotificacaoRepository notificacoes;
    private final ContestacaoRepository contestacoes;
    private final UsuariosClient usuariosClient;

    public NotificacaoService(
            NotificacaoRepository notificacoes,
            ContestacaoRepository contestacoes,
            UsuariosClient usuariosClient) {

        this.notificacoes = notificacoes;
        this.contestacoes = contestacoes;
        this.usuariosClient = usuariosClient;
    }

    @Transactional
    public NotificacaoResponseDTO criar(
            CriarNotificacaoDTO dto,
            UsuarioAutenticado usuario) {

        exigirAdministrador(usuario);

        UnidadeResponseDTO unidade;

        try {
            unidade = usuariosClient.buscarUnidade(
                dto.unidadeId(),
                usuario.authorization()
            );

        } catch (RuntimeException ex) {

            Throwable causa = ex;

            while (causa != null) {
                if (causa instanceof FeignException.NotFound) {
                    throw new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Unidade nao encontrada."
                    );
                }

                if (causa instanceof FeignException.Forbidden
                        || causa instanceof FeignException.Unauthorized) {
                    throw new ApiException(
                        HttpStatus.FORBIDDEN,
                        "Consulta da unidade nao autorizada."
                    );
                }

                causa = causa.getCause();
            }

            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Servico de usuarios indisponivel."
            );
        }

        if (unidade == null
                || unidade.proprietarioId() == null
                || unidade.proprietarioId() <= 0
                || !dto.unidadeId().equals(unidade.id())) {

            throw new ApiException(
                HttpStatus.CONFLICT,
                "Unidade sem proprietario valido."
            );
        }

        Notificacao notificacao = new Notificacao(
            dto.unidadeId(),
            unidade.proprietarioId(),
            dto.tipoInfracao().trim(),
            dto.descricao().trim(),
            dto.dataOcorrencia()
        );

        return converter(
            notificacoes.save(notificacao), usuario
        );
    }

    @Transactional(readOnly = true)
    public List<NotificacaoResponseDTO> listar(
            Long unidadeId,
            StatusNotificacao status,
            UsuarioAutenticado usuario) {

        if (!usuario.administrador()
                && !usuario.proprietario()) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "Perfil nao autorizado."
            );
        }

        Long proprietarioId = usuario.administrador()
            ? null : usuario.id();

        return notificacoes.buscarComFiltros(
                unidadeId, status, proprietarioId
            )
            .stream()
            .map(n -> converter(n, usuario))
            .toList();
    }

    @Transactional(readOnly = true)
    public NotificacaoResponseDTO detalhar(
            Long id, UsuarioAutenticado usuario) {

        Notificacao notificacao = buscar(id);
        verificarAcesso(notificacao, usuario);

        return converter(notificacao, usuario);
    }

    public Notificacao buscar(Long id) {

        return notificacoes.findById(id)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "Notificacao nao encontrada."
            ));
    }

    public void verificarAcesso(
            Notificacao notificacao,
            UsuarioAutenticado usuario) {

        if (usuario.administrador()) {
            return;
        }

        if (usuario.proprietario()
                && notificacao.getProprietarioId()
                    .equals(usuario.id())) {
            return;
        }

        throw new ApiException(
            HttpStatus.FORBIDDEN,
            "Voce nao possui acesso a esta notificacao."
        );
    }

    public void exigirAdministrador(UsuarioAutenticado usuario) {

        if (!usuario.administrador()) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "Operacao exclusiva de administradores."
            );
        }
    }

    public boolean prazoValido(Notificacao notificacao) {

        LocalDateTime limite =
            notificacao.getDataRegistro().plusDays(5);

        return !LocalDateTime.now().isAfter(limite);
    }

    public NotificacaoResponseDTO converter(
            Notificacao notificacao,
            UsuarioAutenticado usuario) {

        Contestacao contestacao = contestacoes
            .findByNotificacaoId(notificacao.getId())
            .orElse(null);

        ContestacaoResponseDTO contestacaoDTO =
            contestacao == null ? null
            : new ContestacaoResponseDTO(
                contestacao.getId(),
                contestacao.getTexto(),
                contestacao.getDataEnvio(),
                contestacao.getStatus(),
                contestacao.getJustificativa(),
                contestacao.getDataAnalise()
            );

        boolean contestacaoAberta =
            contestacao != null
            && contestacao.getStatus()
                == StatusContestacao.AGUARDANDO_ANALISE;

        boolean contestavel =
            usuario.proprietario()
            && notificacao.getProprietarioId().equals(usuario.id())
            && notificacao.getStatus() == StatusNotificacao.PENDENTE
            && contestacao == null
            && prazoValido(notificacao);

        return new NotificacaoResponseDTO(
            notificacao.getId(),
            notificacao.getUnidadeId(),
            notificacao.getProprietarioId(),
            notificacao.getTipoInfracao(),
            notificacao.getDescricao(),
            notificacao.getDataOcorrencia(),
            notificacao.getDataRegistro(),
            notificacao.getStatus(),
            contestavel,
            contestacaoAberta,
            contestacaoDTO
        );
    }
}