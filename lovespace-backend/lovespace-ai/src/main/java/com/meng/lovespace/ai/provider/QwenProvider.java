package com.meng.lovespace.ai.provider;

import com.alibaba.dashscope.aigc.multimodalconversation.MultiModalConversation;
import com.alibaba.dashscope.aigc.multimodalconversation.MultiModalConversationMessage;
import com.alibaba.dashscope.aigc.multimodalconversation.MultiModalConversationParam;
import com.alibaba.dashscope.aigc.multimodalconversation.MultiModalConversationResult;
import com.alibaba.dashscope.aigc.multimodalconversation.MultiModalMessageItemText;
import com.alibaba.dashscope.common.Role;
import com.meng.lovespace.ai.dto.ChatTurn;
import io.reactivex.Flowable;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/**
 * 通义千问（阿里云 DashScope），使用官方 dashscope-sdk-java。
 * qwen3.8-flash 等多模态模型须走 MultiModalConversation 端点（multimodal-generation），
 * 纯文本消息以 text 内容项传入即可，不能继续使用 Generation 端点（否则报 url error）。
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "spring.ai.dashscope", name = "api-key")
public class QwenProvider implements LLMProvider {

    @Value("${spring.ai.dashscope.api-key}")
    private String apiKey;

    /** 默认模型名，与 {@code spring.ai.model} 对齐 */
    @Value("${spring.ai.model:qwen3.8-flash}")
    private String model;

    @Override
    public String name() {
        return "qwen";
    }

    @Override
    public String chat(String userMessage) {
        return complete(List.of(textMessage(Role.USER.getValue(), userMessage)));
    }

    /**
     * 使用系统提示词 + 用户内容调用通义千问（适用于结构化输出、情感分析等场景）。
     *
     * @param systemPrompt 系统角色说明
     * @param userContent 用户侧数据或指令
     * @return 模型完整文本
     */
    @Override
    public String chatWithSystem(String systemPrompt, String userContent) {
        List<MultiModalConversationMessage> messages =
                List.of(
                        textMessage(Role.SYSTEM.getValue(), systemPrompt),
                        textMessage(Role.USER.getValue(), userContent));
        return complete(messages);
    }

    /**
     * 使用 DashScope 原生多轮 messages，避免把整段对话塞进单条 system 导致模型不遵循上文。
     */
    @Override
    public String chatWithSystemAndHistory(
            String systemPrompt, List<ChatTurn> priorTurns, String currentUserMessage) {
        return complete(buildChatMessages(systemPrompt, priorTurns, currentUserMessage));
    }

    @Override
    public void chatWithSystemAndHistoryStreaming(
            String systemPrompt,
            List<ChatTurn> priorTurns,
            String currentUserMessage,
            Consumer<String> onDelta) {
        List<MultiModalConversationMessage> messages =
                buildChatMessages(systemPrompt, priorTurns, currentUserMessage);
        if (!StringUtils.hasText(apiKey)) {
            throw new IllegalStateException("spring.ai.dashscope.api-key 未配置");
        }
        MultiModalConversationParam param =
                MultiModalConversationParam.builder()
                        .apiKey(apiKey.trim())
                        .model(model)
                        .messages(messages)
                        .incrementalOutput(true)
                        .build();
        try {
            MultiModalConversation conv = new MultiModalConversation();
            Flowable<MultiModalConversationResult> flow = conv.streamCall(param);
            flow.blockingForEach(
                    r -> {
                        String t = extractAssistantContent(r);
                        if (StringUtils.hasText(t)) {
                            onDelta.accept(t);
                        }
                    });
        } catch (Exception e) {
            log.warn("DashScope 流式调用失败: {}", e.toString());
            throw new RuntimeException("通义千问流式调用失败: " + e.getMessage(), e);
        }
    }

    /** 纯文本消息：多模态端点的 content 是内容项列表，文本项用 MultiModalMessageItemText。 */
    private static MultiModalConversationMessage textMessage(String role, String text) {
        return MultiModalConversationMessage.builder()
                .role(role)
                .content(List.of(new MultiModalMessageItemText(text)))
                .build();
    }

    private static List<MultiModalConversationMessage> buildChatMessages(
            String systemPrompt, List<ChatTurn> priorTurns, String currentUserMessage) {
        List<MultiModalConversationMessage> messages = new ArrayList<>();
        if (StringUtils.hasText(systemPrompt)) {
            messages.add(textMessage(Role.SYSTEM.getValue(), systemPrompt.trim()));
        }
        if (priorTurns != null) {
            for (ChatTurn t : priorTurns) {
                if (t == null) {
                    continue;
                }
                String body = t.content() != null ? t.content() : "";
                if ("user".equalsIgnoreCase(t.role())) {
                    messages.add(textMessage(Role.USER.getValue(), body));
                } else {
                    messages.add(textMessage(Role.ASSISTANT.getValue(), body));
                }
            }
        }
        messages.add(textMessage(Role.USER.getValue(), currentUserMessage));
        return messages;
    }

    private static String extractAssistantContent(MultiModalConversationResult result) {
        if (result == null
                || result.getOutput() == null
                || result.getOutput().getChoices() == null
                || result.getOutput().getChoices().isEmpty()) {
            return "";
        }
        // 多模态返回的 content 是内容项列表（如 [{"text": "..."}]），拼接所有文本项
        List<Map<String, Object>> content =
                result.getOutput().getChoices().get(0).getMessage().getContent();
        if (content == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        for (Map<String, Object> item : content) {
            Object text = item != null ? item.get("text") : null;
            if (text != null) {
                sb.append(text);
            }
        }
        return sb.toString();
    }

    private String complete(List<MultiModalConversationMessage> messages) {
        if (!StringUtils.hasText(apiKey)) {
            throw new IllegalStateException("spring.ai.dashscope.api-key 未配置");
        }
        MultiModalConversationParam param =
                MultiModalConversationParam.builder()
                        .apiKey(apiKey.trim())
                        .model(model)
                        .messages(messages)
                        .build();
        try {
            MultiModalConversation conv = new MultiModalConversation();
            MultiModalConversationResult result = conv.call(param);
            String text = extractAssistantContent(result);
            if (!StringUtils.hasText(text)) {
                throw new IllegalStateException("DashScope 返回为空");
            }
            return text;
        } catch (Exception e) {
            log.warn("DashScope 调用失败: {}", e.toString());
            throw new RuntimeException("通义千问调用失败: " + e.getMessage(), e);
        }
    }
}
