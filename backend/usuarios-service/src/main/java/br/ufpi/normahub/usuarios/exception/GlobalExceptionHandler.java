package br.ufpi.normahub.usuarios.exception;

import br.ufpi.normahub.usuarios.dto.ErroResponseDTO;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErroResponseDTO> tratarApi(ApiException ex) {
        return resposta(ex.getStatus(), ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErroResponseDTO> tratarValidacao(
            MethodArgumentNotValidException ex) {

        String mensagem = ex.getBindingResult()
            .getFieldErrors()
            .stream()
            .map(e -> e.getField() + ": " + e.getDefaultMessage())
            .findFirst()
            .orElse("Dados invalidos.");

        return resposta(HttpStatus.BAD_REQUEST, mensagem);
    }

    @ExceptionHandler({
        HttpMessageNotReadableException.class,
        MethodArgumentTypeMismatchException.class
    })
    public ResponseEntity<ErroResponseDTO> tratarDadosInvalidos(
            Exception ex) {

        return resposta(
            HttpStatus.BAD_REQUEST,
            "Dados ou parametros invalidos."
        );
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErroResponseDTO> tratarAcesso(
            AccessDeniedException ex) {

        return resposta(
            HttpStatus.FORBIDDEN,
            "Acesso nao autorizado."
        );
    }

    private ResponseEntity<ErroResponseDTO> resposta(
            HttpStatus status, String mensagem) {

        return ResponseEntity.status(status)
            .body(new ErroResponseDTO(status.value(), mensagem));
    }
}
