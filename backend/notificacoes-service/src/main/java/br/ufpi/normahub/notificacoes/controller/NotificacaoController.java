package br.ufpi.normahub.notificacoes.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import br.ufpi.normahub.notificacoes.config.UsuarioAutenticado;
import br.ufpi.normahub.notificacoes.dto.*;
import br.ufpi.normahub.notificacoes.enums.StatusNotificacao;
import br.ufpi.normahub.notificacoes.service.NotificacaoService;

@RestController
@RequestMapping("/api/notificacoes")
public class NotificacaoController {

    private final NotificacaoService service;

    public NotificacaoController(NotificacaoService service) {
        this.service = service;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<NotificacaoResponseDTO> criar(
            @Valid @RequestBody CriarNotificacaoDTO dto,
            @AuthenticationPrincipal Jwt jwt) {

        NotificacaoResponseDTO resposta = service.criar(
            dto, UsuarioAutenticado.de(jwt)
        );

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(resposta);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','PROPRIETARIO')")
    public List<NotificacaoResponseDTO> listar(
            @RequestParam(name = "unidadeId", required = false)
            Long unidadeId,
            @RequestParam(name = "status", required = false)
            StatusNotificacao status,
            @AuthenticationPrincipal Jwt jwt) {

        return service.listar(
            unidadeId,
            status,
            UsuarioAutenticado.de(jwt)
        );
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','PROPRIETARIO')")
    public NotificacaoResponseDTO detalhar(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal Jwt jwt) {

        return service.detalhar(
            id, UsuarioAutenticado.de(jwt)
        );
    }
}