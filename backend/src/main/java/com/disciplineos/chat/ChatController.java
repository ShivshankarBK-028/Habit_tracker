package com.disciplineos.chat;

import com.disciplineos.auth.UserAccount;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat/messages")
public class ChatController {
    private final ChatMessageRepository messages;
    public ChatController(ChatMessageRepository messages){this.messages=messages;}
    public record MessageInput(@NotBlank @Size(max=1000) String message){}
    public record MessageOutput(String id,String username,String message,Instant timestamp){}
    @GetMapping public List<MessageOutput> history(@RequestParam(defaultValue="100") int limit){return messages.findAllByOrderByCreatedAtDesc(PageRequest.of(0,Math.min(100,Math.max(1,limit)))).stream().map(ChatController::out).toList();}
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public MessageOutput send(@Valid @RequestBody MessageInput input,Authentication authentication){var user=(UserAccount)authentication.getPrincipal();var saved=messages.save(new ChatMessage(null,user.id(),user.username(),input.message().trim(),Instant.now()));return out(saved);}
    private static MessageOutput out(ChatMessage message){return new MessageOutput(message.id(),message.username(),message.message(),message.createdAt());}
}
