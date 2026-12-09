package br.ufpi.normahub.usuarios.dto;

import br.ufpi.normahub.usuarios.entity.Unidade;

public record UnidadeResponseDTO(
    Long id,
    String numero,
    String bloco,
    Long proprietarioId
) {

    public static UnidadeResponseDTO de(Unidade unidade) {
        return new UnidadeResponseDTO(
            unidade.getId(),
            unidade.getNumero(),
            unidade.getBloco(),
            unidade.getProprietario().getId()
        );
    }
}
