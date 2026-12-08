package br.ufpi.normahub.notificacoes.client;

import br.ufpi.normahub.notificacoes.dto.UnidadeResponseDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(
    name = "usuarios-service",
    url = "${usuarios.service.url:}"
)
public interface UsuariosClient {

    @GetMapping("/api/unidades/{id}")
    UnidadeResponseDTO buscarUnidade(
        @PathVariable("id") Long id,
        @RequestHeader("Authorization") String authorization
    );
}