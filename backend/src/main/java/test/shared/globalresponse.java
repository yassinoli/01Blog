package test.shared;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import java.util.List;

@Getter
@Setter
@AllArgsConstructor
public class globalresponse<T> {
    private final static String message = "Success";
    private final static String error = "Error";

    private String status;
    private T data;
    private List<Erroritems> errors;


    public record Erroritems(String code, String message) {}

    public globalresponse(List<Erroritems> Errors) {
        this.status = error;
        this.data = null;
        this.errors = Errors;
    }

    public globalresponse(T data){
        this.status = message;
        this.data = data;
        this.errors = null;
    }
}