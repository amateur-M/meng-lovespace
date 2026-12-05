package com.meng.lovespace.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 修改密码请求体：校验旧密码后写入新密码哈希。
 *
 * @param oldPassword 当前密码（明文，传输层建议 HTTPS）
 * @param newPassword 新密码（明文，6-72 位，不能与当前密码相同）
 */
public record ChangePasswordRequest(
        @NotBlank @Size(min = 6, max = 72) String oldPassword,
        @NotBlank @Size(min = 6, max = 72) String newPassword) {}
