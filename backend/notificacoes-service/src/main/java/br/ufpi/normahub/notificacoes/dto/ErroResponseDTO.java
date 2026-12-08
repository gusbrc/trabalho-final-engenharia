package br.ufpi.normahub.notificacoes.dto;

public record ErroResponseDTO(
    int status,
    String mensagem
) {}