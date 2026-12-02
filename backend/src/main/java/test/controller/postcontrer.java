package test.controller;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/post")
public class postcontrer{
    @GetMapping()
    public ResponseEntity<String> hello(){
        return ResponseEntity.ok("hello from post");
    }
}