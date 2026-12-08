package br.ufpi.normahub.notificacoes.exception;

import br.ufpi.normahub.notificacoes.dto.ErroResponseDTO;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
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

    @ExceptionHandler({
        DataIntegrityViolationException.class,
        OptimisticLockingFailureException.class
    })
    public ResponseEntity<ErroResponseDTO> tratarConflito(
            Exception ex) {

        return resposta(
            HttpStatus.CONFLICT,
            "Conflito de dados. Atualize a consulta e tente novamente."
        );
    }

    private ResponseEntity<ErroResponseDTO> resposta(
            HttpStatus status, String mensagem) {

        return ResponseEntity.status(status)
            .body(new ErroResponseDTO(status.value(), mensagem));
    }
}