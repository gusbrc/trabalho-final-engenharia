package br.ufpi.normahub.notificacoes.controller;

import jakarta.validation.Valid;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import br.ufpi.normahub.notificacoes.config.UsuarioAutenticado;
import br.ufpi.normahub.notificacoes.dto.*;
import br.ufpi.normahub.notificacoes.service.ContestacaoService;

@RestController
@RequestMapping("/api/notificacoes/{id}/contestacao")
public class ContestacaoController {

    private final ContestacaoService service;

    public ContestacaoController(ContestacaoService service) {
        this.service = service;
    }

    @PostMapping
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public ResponseEntity<NotificacaoResponseDTO> contestar(
            @PathVariable("id") Long id,
            @Valid @RequestBody CriarContestacaoDTO dto,
            @AuthenticationPrincipal Jwt jwt) {

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.contestar(
                id, dto, UsuarioAutenticado.de(jwt)
            ));
    }

    @PatchMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public NotificacaoResponseDTO analisar(
            @PathVariable("id") Long id,
            @Valid @RequestBody AnalisarContestacaoDTO dto,
            @AuthenticationPrincipal Jwt jwt) {

        return service.analisar(
            id, dto, UsuarioAutenticado.de(jwt)
        );
    }
}