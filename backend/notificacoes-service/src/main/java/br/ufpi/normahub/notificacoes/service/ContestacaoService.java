package br.ufpi.normahub.notificacoes.service;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.ufpi.normahub.notificacoes.config.UsuarioAutenticado;
import br.ufpi.normahub.notificacoes.dto.*;
import br.ufpi.normahub.notificacoes.entity.*;
import br.ufpi.normahub.notificacoes.enums.*;
import br.ufpi.normahub.notificacoes.exception.ApiException;
import br.ufpi.normahub.notificacoes.repository.*;

@Service
public class ContestacaoService {

    private final NotificacaoService notificacaoService;
    private final NotificacaoRepository notificacoes;
    private final ContestacaoRepository contestacoes;

    public ContestacaoService(
            NotificacaoService notificacaoService,
            NotificacaoRepository notificacoes,
            ContestacaoRepository contestacoes) {

        this.notificacaoService = notificacaoService;
        this.notificacoes = notificacoes;
        this.contestacoes = contestacoes;
    }

    @Transactional
    public NotificacaoResponseDTO contestar(
            Long id,
            CriarContestacaoDTO dto,
            UsuarioAutenticado usuario) {

        if (!usuario.proprietario()) {

            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "Somente proprietarios podem contestar."
            );
        }

        Notificacao notificacao = notificacaoService.buscar(id);

        notificacaoService.verificarAcesso(notificacao, usuario);

        if (contestacoes.existsByNotificacaoId(id)) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "Esta notificacao ja possui uma contestacao."
            );
        }

        if (notificacao.getStatus()
                != StatusNotificacao.PENDENTE) {

            throw new ApiException(
                HttpStatus.CONFLICT,
                "Somente notificacoes pendentes podem ser contestadas."
            );
        }

        if (!notificacaoService.prazoValido(notificacao)) {

            throw new ApiException(
                HttpStatus.CONFLICT,
                "O prazo de contestacao expirou."
            );
        }

        Contestacao contestacao = new Contestacao(
            notificacao,
            dto.texto().trim()
        );

        notificacao.setStatus(StatusNotificacao.CONTESTADA);

        notificacoes.save(notificacao);
        contestacoes.saveAndFlush(contestacao);

        return notificacaoService.converter(
            notificacao, usuario
        );
    }

    @Transactional
    public NotificacaoResponseDTO analisar(
            Long id,
            AnalisarContestacaoDTO dto,
            UsuarioAutenticado usuario) {

        notificacaoService.exigirAdministrador(usuario);

        Notificacao notificacao = notificacaoService.buscar(id);

        Contestacao contestacao = contestacoes
            .findByNotificacaoId(id)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "Contestacao nao encontrada."
            ));

        if (notificacao.getStatus()
                != StatusNotificacao.CONTESTADA
                || contestacao.getStatus()
                != StatusContestacao.AGUARDANDO_ANALISE) {

            throw new ApiException(
                HttpStatus.CONFLICT,
                "Esta contestacao nao aguarda analise."
            );
        }

        if (dto.decisao() != StatusContestacao.ACEITA
                && dto.decisao() != StatusContestacao.REJEITADA) {

            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "A decisao deve ser ACEITA ou REJEITADA."
            );
        }

        if (dto.decisao() == StatusContestacao.REJEITADA
                && (dto.justificativa() == null
                    || dto.justificativa().isBlank())) {

            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "A rejeicao exige uma justificativa."
            );
        }

        contestacao.setStatus(dto.decisao());

        contestacao.setJustificativa(
            dto.justificativa() == null
                ? null : dto.justificativa().trim()
        );

        contestacao.setDataAnalise(LocalDateTime.now());

        notificacao.setStatus(StatusNotificacao.ENCERRADA);

        contestacoes.save(contestacao);
        notificacoes.saveAndFlush(notificacao);

        return notificacaoService.converter(
            notificacao, usuario
        );
    }
}