package br.ufpi.normahub.usuarios.security;

import org.springframework.security.oauth2.jwt.Jwt;

public record UsuarioAutenticado(
    Long id,
    String perfil
) {

    public static UsuarioAutenticado de(Jwt jwt) {

        Long id = Long.valueOf(
            String.valueOf((Object) jwt.getClaim("userId"))
        );

        return new UsuarioAutenticado(
            id,
            jwt.getClaimAsString("perfil")
        );
    }

    public boolean administrador() {
        return "ADMINISTRADOR".equals(perfil);
    }

    public boolean proprietario() {
        return "PROPRIETARIO".equals(perfil);
    }
}
