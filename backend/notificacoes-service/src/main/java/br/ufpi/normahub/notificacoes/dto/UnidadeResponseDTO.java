package br.ufpi.normahub.notificacoes.dto;

public record UnidadeResponseDTO(
    Long id,
    String numero,
    String bloco,
    Long proprietarioId
) {}