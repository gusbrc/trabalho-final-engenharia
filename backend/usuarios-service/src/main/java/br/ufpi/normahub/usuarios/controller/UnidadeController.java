package br.ufpi.normahub.usuarios.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import br.ufpi.normahub.usuarios.dto.UnidadeResponseDTO;
import br.ufpi.normahub.usuarios.security.UsuarioAutenticado;
import br.ufpi.normahub.usuarios.service.UnidadeService;

@RestController
@RequestMapping("/api/unidades")
public class UnidadeController {

    private final UnidadeService service;

    public UnidadeController(UnidadeService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','PROPRIETARIO')")
    public List<UnidadeResponseDTO> listar(
            @AuthenticationPrincipal Jwt jwt) {

        return service.listar(UsuarioAutenticado.de(jwt));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','PROPRIETARIO')")
    public UnidadeResponseDTO buscar(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal Jwt jwt) {

        return service.buscar(id, UsuarioAutenticado.de(jwt));
    }
}
