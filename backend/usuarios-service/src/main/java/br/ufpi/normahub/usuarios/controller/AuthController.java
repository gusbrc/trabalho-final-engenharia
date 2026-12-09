package br.ufpi.normahub.usuarios.controller;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import br.ufpi.normahub.usuarios.dto.*;
import br.ufpi.normahub.usuarios.service.AuthService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/login")
    public LoginResponseDTO login(
            @Valid @RequestBody LoginRequestDTO dto) {

        return service.login(dto);
    }
}
