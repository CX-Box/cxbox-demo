package org.demo.service.cxbox.inner;

import static org.cxbox.api.data.dao.SpecificationUtils.and;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.cxbox.core.crudma.bc.BusinessComponent;
import org.cxbox.core.crudma.impl.VersionAwareResponseService;
import org.cxbox.core.dao.impl.FuzzySearchService;
import org.cxbox.core.dto.rowmeta.ActionResultDTO;
import org.cxbox.core.dto.rowmeta.CreateResult;
import org.demo.dto.cxbox.inner.ClientReadDTO;
import org.demo.entity.Client;
import org.demo.entity.Client_;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

/**
 * CXBOX-1456: DB-backed data source for a {@code suggestionPickList} field.
 * <p>
 * The field sends only the request parameter {@code query} (the UI does not filter: {@code filterOption=false});
 * all filtering is done here. The algorithm depends on {@code cxbox.search.fuzzy.*} in {@code application.yml}:
 * <ul>
 *   <li>{@code enabled=false} (default): {@code lower(full_name) LIKE '%query%'} — the old behaviour.</li>
 *   <li>{@code enabled=true}: normalised tokens search (lower case, ё→е, punctuation stripped),
 *       AND over words, identical for PostgreSQL and Oracle. No extension needed.</li>
 *   <li>{@code typo-enabled=true} (PostgreSQL only, needs {@code pg_trgm} and {@code fuzzystrmatch}):
 *       if the exact stage finds nothing, a typo-tolerant second query runs — see {@link FuzzySearchService}
 *       and the ticket description for which typos are found and which are not.</li>
 * </ul>
 */
@SuppressWarnings({"java:S3252", "java:S1186", "java:S1170"})
@Service
@RequiredArgsConstructor
public class ClientSuggestionService extends VersionAwareResponseService<ClientReadDTO, Client> {

	private static final String QUERY_PARAMETER = "query";

	@Getter(onMethod_ = @Override)
	private final Class<ClientPickListMeta> meta = ClientPickListMeta.class;

	private final FuzzySearchService fuzzySearchService;

	@Override
	protected Specification<Client> getSpecification(BusinessComponent bc) {
		Specification<Client> specification = super.getSpecification(bc);
		String query = bc.getParameters() == null ? null : bc.getParameters().getParameter(QUERY_PARAMETER);
		if (StringUtils.isBlank(query)) {
			return specification;
		}
		Specification<Client> scope = and(getParentSpecification(bc), specification);
		Specification<Client> search = fuzzySearchService.contains(Client.class, Client_.fullName, query, scope);
		return and(search, specification);
	}

	@Override
	protected CreateResult<ClientReadDTO> doCreateEntity(Client entity, BusinessComponent bc) {
		return null;
	}

	@Override
	protected ActionResultDTO<ClientReadDTO> doUpdateEntity(Client entity, ClientReadDTO data, BusinessComponent bc) {
		return null;
	}

}
