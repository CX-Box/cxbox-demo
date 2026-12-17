package org.demo.test;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Root;
import java.util.List;
import org.cxbox.core.config.properties.SearchProperties;
import org.cxbox.core.dao.impl.FuzzySearchService;
import org.cxbox.core.dao.impl.FuzzyTextSearch;
import org.hibernate.Session;
import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.data.jpa.domain.Specification;

@EnabledIfSystemProperty(named = "test.dbUrl", matches = "jdbc:postgresql:.*")
class ClientSuggestionSearchTest {

	private static final String FEDOROV = "Фёдоров Пётр Сергеевич";
	private static final String FEDOR = "Фёдор Смирнов";
	private static final String IVAN = "Иван Петров";

	@Test
	void exactAndTypoSearchUseTheSameResultSetForListAndCount() {
		SearchProperties.Fuzzy settings = new SearchProperties.Fuzzy();
		settings.setEnabled(true);
		settings.setTypoEnabled(true);
		FuzzyTextSearch.configure(settings);
		try (SessionFactory factory = new Configuration().addAnnotatedClass(SearchClient.class)
				.setProperty("hibernate.connection.url", System.getProperty("test.dbUrl"))
				.setProperty("hibernate.connection.username", System.getProperty("test.dbUser", "postgres"))
				.setProperty("hibernate.connection.password", System.getProperty("test.dbPassword", ""))
				.buildSessionFactory();
				Session session = factory.openSession()) {
			session.beginTransaction();
			try {
				createFixtures(session);
				assertMatches(session, "  ПЁТР, Федоров ", null, FEDOROV);
				assertMatches(session, "иван", null, IVAN);
				assertMatches(session, "федров", null, FEDOROV, FEDOR);
				assertMatches(session, "федров серг", null, FEDOROV);
				assertMatches(session, "ивон", (root, query, cb) -> cb.equal(root.get("id"), 3L), IVAN);
				Specification<SearchClient> fedorov = (root, query, cb) -> cb.equal(root.get("id"), 1L);
				for (String input : List.of("федоррв", "федороов", "фдеоров", "федаров", "федарев", "федоров петор")) {
					assertMatches(session, input, fedorov, FEDOROV);
				}
				assertMatches(session, "ивн", (root, query, cb) -> cb.equal(root.get("id"), 3L), IVAN);
				assertMatches(session, "иваан", null, IVAN);
				assertMatches(session, "24", null, "ООО Альфа 24");
				for (String input : List.of("ивна", "федрв", "фадурив", "альфа 25", "atljhjd", "fedorov", "федоровпетр", "пр", "кит")) {
					assertMatches(session, input, null);
				}
				settings.setTypoFallbackBelow(2);
				assertMatches(session, "иван", null, IVAN, "Ивон Сидоров");
				settings.setTypoThreshold(0.2);
				assertMatches(session, "кит", null, "Кот");
				settings.setTypoEnabled(false);
				assertMatches(session, "федров", null);
			} finally {
				session.getTransaction().rollback();
			}
		} finally {
			FuzzyTextSearch.configure(new SearchProperties.Fuzzy());
		}
	}

	private void createFixtures(Session session) {
		session.createNativeMutationQuery("create extension if not exists pg_trgm").executeUpdate();
		session.createNativeMutationQuery("create extension if not exists fuzzystrmatch").executeUpdate();
		session.createNativeMutationQuery("create temporary table cxbox_1456_typo_sample (id bigint, full_name text)")
				.executeUpdate();
		String[] names = {FEDOROV, FEDOR, IVAN, "Ивон Сидоров", "ООО Альфа 24", "Кот"};
		for (int i = 0; i < names.length; i++) {
			session.createNativeMutationQuery("insert into cxbox_1456_typo_sample (id, full_name) values (:id, :name)")
					.setParameter("id", i + 1L).setParameter("name", names[i]).executeUpdate();
		}
	}

	private void assertMatches(Session session, String input, Specification<SearchClient> scope, String... expected) {
		var field = session.getMetamodel().entity(SearchClient.class).getSingularAttribute("fullName", String.class);
		var fuzzySearch = new FuzzySearchService(List.of(session));
		Specification<SearchClient> search = fuzzySearch.contains(SearchClient.class, field, input, scope);
		Specification<SearchClient> filters = scope == null ? search : search.and(scope);
		CriteriaBuilder cb = session.getCriteriaBuilder();
		CriteriaQuery<SearchClient> list = cb.createQuery(SearchClient.class);
		Root<SearchClient> listRoot = list.from(SearchClient.class);
		list.select(listRoot).where(filters.toPredicate(listRoot, list, cb));
		assertThat(session.createQuery(list).getResultList()).as(input)
				.extracting(client -> client.fullName).containsExactly(expected);

		CriteriaQuery<Long> count = cb.createQuery(Long.class);
		Root<SearchClient> countRoot = count.from(SearchClient.class);
		count.select(cb.count(countRoot)).where(filters.toPredicate(countRoot, count, cb));
		assertThat(session.createQuery(count).getSingleResult()).as(input).isEqualTo((long) expected.length);
	}

	@Entity
	@Table(name = "cxbox_1456_typo_sample")
	public static class SearchClient {

		@Id
		private Long id;

		@Column(name = "full_name")
		private String fullName;

	}

}
