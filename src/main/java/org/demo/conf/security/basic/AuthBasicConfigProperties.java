package org.demo.conf.security.basic;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Setter
@Getter
@ConfigurationProperties(prefix = AuthBasicConfigProperties.APP_AUTH_BASIC_PROP_PREFIX)
public class AuthBasicConfigProperties {

	public static final String APP_AUTH_BASIC_PROP_PREFIX = "app.auth-basic";

	public static final String APP_AUTH_BASIC_PROP_ENABLED = "enabled";

	private Boolean enabled = false;

	/**
	 * Demo has no password storage: with HTTP Basic every user signs in with this password.
	 * Required when {@link #enabled} is true: set it in the environment variable AUTH_BASIC_PASSWORD.
	 */
	private String password;

	@PostConstruct
	void checkPassword() {
		if (Boolean.TRUE.equals(enabled) && (password == null || password.isBlank())) {
			throw new IllegalStateException(
					"HTTP Basic authorization is enabled (app.auth-basic.enabled), but the password is not set: set AUTH_BASIC_PASSWORD"
			);
		}
	}

}
