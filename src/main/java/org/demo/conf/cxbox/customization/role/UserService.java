package org.demo.conf.cxbox.customization.role;

import java.util.Collections;
import java.util.Set;
import lombok.NonNull;
import lombok.RequiredArgsConstructor;
import org.cxbox.api.service.session.CxboxUserDetails;
import org.cxbox.api.service.session.CxboxUserDetailsInterface;
import org.demo.conf.security.basic.AuthBasicConfigProperties;
import org.demo.entity.core.User;
import org.demo.entity.core.User_;
import org.demo.repository.core.UserRepository;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

	private final UserRepository userRepository;

	private final AuthBasicConfigProperties authBasicConfigProperties;

	public User getUserByLogin(String login) {
		return userRepository.findOne(
				(root, cq, cb) -> cb.equal(cb.upper(root.get(User_.login)), login.toUpperCase())
		).orElse(null);
	}

	public CxboxUserDetailsInterface createUserDetails(@NonNull final User user, @NonNull final Set<String> userRole) {
		var userDetails = CxboxUserDetails.builder()
				.id(user.getId())
				.departmentId(user.getDepartmentId())
				.userRoles(userRole)
				.authorities(Collections.emptySet());
		if (Boolean.TRUE.equals(authBasicConfigProperties.getEnabled())) {
			// HTTP Basic compares the password of the request with the one of the UserDetails
			userDetails.username(user.getLogin()).password("{noop}" + authBasicConfigProperties.getPassword());
		}
		return userDetails.build();
	}

}
