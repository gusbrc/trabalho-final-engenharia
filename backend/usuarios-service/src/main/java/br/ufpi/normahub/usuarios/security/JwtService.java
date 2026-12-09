package br.ufpi.normahub.usuarios.security;

import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import br.ufpi.normahub.usuarios.entity.Usuario;

@Service
public class JwtService {

    private final JwtEncoder encoder;
    private final long expiracaoSegundos;

    public JwtService(
            JwtEncoder encoder,
            @Value("${jwt.expiracao-segundos:3600}") long expiracaoSegundos) {

        this.encoder = encoder;
        this.expiracaoSegundos = expiracaoSegundos;
    }

    public String gerar(Usuario usuario) {

        Instant agora = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
            .subject(usuario.getEmail())
            .issuedAt(agora)
            .expiresAt(agora.plusSeconds(expiracaoSegundos))
            .claim("userId", usuario.getId())
            .claim("perfil", usuario.getPerfil().name())
            .build();

        // Sem o header explicito o encoder tenta RS256.
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();

        return encoder
            .encode(JwtEncoderParameters.from(header, claims))
            .getTokenValue();
    }
}
