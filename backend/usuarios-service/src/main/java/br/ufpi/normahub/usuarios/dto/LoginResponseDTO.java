package br.ufpi.normahub.usuarios.dto;

public record LoginResponseDTO(
    String token,
    Long id,
    String nome,
    String perfil
) {}
