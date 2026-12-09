package br.ufpi.normahub.usuarios.dto;

public record ErroResponseDTO(
    int status,
    String mensagem
) {}
