package br.ufpi.normahub.usuarios.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.ufpi.normahub.usuarios.dto.*;
import br.ufpi.normahub.usuarios.entity.Usuario;
import br.ufpi.normahub.usuarios.exception.ApiException;
import br.ufpi.normahub.usuarios.repository.UsuarioRepository;
import br.ufpi.normahub.usuarios.security.JwtService;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UsuarioRepository usuarios,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public LoginResponseDTO login(LoginRequestDTO dto) {

        Usuario usuario = usuarios
            .findByEmailIgnoreCase(dto.email().trim())
            .orElse(null);

        // Mesma resposta para e-mail inexistente e senha incorreta.
        if (usuario == null
                || !passwordEncoder.matches(
                    dto.senha(), usuario.getSenhaHash())) {

            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "E-mail ou senha invalidos."
            );
        }

        return new LoginResponseDTO(
            jwtService.gerar(usuario),
            usuario.getId(),
            usuario.getNome(),
            usuario.getPerfil().name()
        );
    }
}
