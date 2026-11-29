package ro.mariapopa.spendingmanager.auth;

public record MeResponse(String username, UserRole role, Long personId) {}
