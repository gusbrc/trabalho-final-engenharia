package br.ufpi.normahub.usuarios.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.ufpi.normahub.usuarios.dto.UnidadeResponseDTO;
import br.ufpi.normahub.usuarios.entity.Unidade;
import br.ufpi.normahub.usuarios.exception.ApiException;
import br.ufpi.normahub.usuarios.repository.UnidadeRepository;
import br.ufpi.normahub.usuarios.security.UsuarioAutenticado;

@Service
public class UnidadeService {

    private final UnidadeRepository unidades;

    public UnidadeService(UnidadeRepository unidades) {
        this.unidades = unidades;
    }

    @Transactional(readOnly = true)
    public List<UnidadeResponseDTO> listar(UsuarioAutenticado usuario) {

        List<Unidade> lista = usuario.administrador()
            ? unidades.findAllByOrderByBlocoAscNumeroAsc()
            : unidades.findByProprietarioIdOrderByBlocoAscNumeroAsc(
                usuario.id()
            );

        return lista.stream()
            .map(UnidadeResponseDTO::de)
            .toList();
    }

    @Transactional(readOnly = true)
    public UnidadeResponseDTO buscar(
            Long id, UsuarioAutenticado usuario) {

        Unidade unidade = unidades.findById(id)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "Unidade nao encontrada."
            ));

        if (!usuario.administrador()
                && !unidade.getProprietario().getId()
                    .equals(usuario.id())) {

            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "Voce nao possui acesso a esta unidade."
            );
        }

        return UnidadeResponseDTO.de(unidade);
    }
}
