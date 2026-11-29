package ro.mariapopa.spendingmanager.auth;

import java.util.List;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.mariapopa.spendingmanager.common.DuplicateResourceException;
import ro.mariapopa.spendingmanager.common.InvalidPasswordException;
import ro.mariapopa.spendingmanager.common.ResourceNotFoundException;
import ro.mariapopa.spendingmanager.person.Person;
import ro.mariapopa.spendingmanager.person.PersonRepository;
import ro.mariapopa.spendingmanager.common.ResourceNotFoundException;
import ro.mariapopa.spendingmanager.person.Person;
import ro.mariapopa.spendingmanager.person.PersonRepository;

@Service
@Transactional
public class UserService {
    private final AppUserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private PersonRepository personRepository;

    public UserService(
            AppUserRepository repository, PasswordEncoder passwordEncoder, PersonRepository personRepository) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.personRepository = personRepository;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> findAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public UserResponse create(UserRequest request) {
        String username = request.username().trim();
        if (repository.existsByUsername(username)) {
            throw new DuplicateResourceException("User", username);
        }
        AppUser user = new AppUser();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());

        Person person = resolvePerson(request.personId());
        user.setPerson(person);

        AppUser saved = repository.save(user);

        return toResponse(saved);
    }

    public void changePassword(String username, ChangePasswordRequest request) {
        AppUser user = requireUserByUsername(username);
        AppUser user = requireUserByUsername(username);
        if (!passwordEncoder.matches(request.oldPassword(), user.getPasswordHash()))
            throw new InvalidPasswordException();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
    }

    @Transactional(readOnly = true)
    public MeResponse getMe(String username, UserRole role) {
        AppUser user = requireUserByUsername(username);
        Person person = user.getPerson();

        return new MeResponse(user.getUsername(), role, (person != null ? person.getId() : null));
    }

    public UserResponse updatePerson(Long userId, Long personId) {
        AppUser user = repository
                .findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        Person person = resolvePerson(personId);
        user.setPerson(person);

        return toResponse(user);
    }

    public AppUser requireUserByUsername(String username) {
        return repository
                .findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
    }

    @Transactional(readOnly = true)
    public MeResponse getMe(String username, UserRole role) {
        AppUser user = requireUserByUsername(username);
        Person person = user.getPerson();

        return new MeResponse(user.getUsername(), role, (person != null ? person.getId() : null));
    }

    public AppUser requireUserByUsername(String username) {
        return repository
                .findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
    }

    private UserResponse toResponse(AppUser user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getRole(),
                user.isEnabled(),
                (user.getPerson() != null ? user.getPerson().getId() : null));
    }

    private Person resolvePerson(Long personId) {
        if (personId == null) {
            return null;
        }

        return personRepository.findById(personId).orElseThrow(() -> new ResourceNotFoundException("Person", personId));
    }
}
