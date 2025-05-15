package com.example.metermestrobackend;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.Environment;
import org.springframework.scheduling.annotation.EnableScheduling; // Import @EnableScheduling


@SpringBootApplication
@EnableScheduling // Enable Spring's scheduled task execution
public class MeterMestroBackendApplication {

	private static final Logger log = LoggerFactory.getLogger(MeterMestroBackendApplication.class);

	public static void main(String[] args) {
		ConfigurableApplicationContext context = SpringApplication.run(MeterMestroBackendApplication.class, args);
		Environment env = context.getEnvironment();
		String port = env.getProperty("server.port", "8080");
		String contextPath = env.getProperty("server.servlet.context-path", "");
		log.info("\n----------------------------------------------------------\n\t" +
						 "Application '{}' is running! Access URLs:\n\t" +
						 "Local: \t\thttp://localhost:{}{}\n\t" +
						 // Add external URL if known or applicable
						 // "External: \thttp://{}:{}{}\n\t" +
						 "Profile(s): \t{}\n----------------------------------------------------------",
				 env.getProperty("spring.application.name", "MeterMaestro Backend"),
				 port,
				 contextPath,
				 env.getActiveProfiles());
	}

}
