package com.disciplineos.chat;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("chat_messages")
public record ChatMessage(@Id String id,String senderId,String username,String message,@Indexed Instant createdAt) {}
