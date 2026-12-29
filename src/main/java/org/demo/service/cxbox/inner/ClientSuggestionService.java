package org.demo.service.cxbox.inner;

import static org.cxbox.api.data.dao.SpecificationUtils.and;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.cxbox.core.crudma.bc.BusinessComponent;
import org.cxbox.core.crudma.impl.VersionAwareResponseService;
import org.cxbox.core.dao.impl.FuzzyTextSearch;
import org.cxbox.core.dto.rowmeta.ActionResultDTO;
import org.cxbox.core.dto.rowmeta.CreateResult;
import org.demo.conf.cxbox.extension.fulltextsearch.FullTextSearchExt;
import org.demo.dto.cxbox.inner.ClientReadDTO;
import org.demo.entity.Client;
import org.demo.entity.Client_;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

/**
 * CXBOX-1456: DB-backed data source for a {@code suggestionPickList} field.
 * The field sends only the parameter {@code query} (the UI does not filter anything: {@code filterOption=false}),
 * so the search algorithm is fully defined here. With {@code -Dcxbox.search.fuzzy=true} the same algorithm
 * as for the {@code contains} filter of the table is used ({@link FuzzyTextSearch}), otherwise the old
 * "lower(col) like %query%".
 */
@SuppressWarnings({"java:S3252", "java:S1186", "java:S1170"})
@Service
@RequiredArgsConstructor
public class ClientSuggestionService extends VersionAwareResponseService<ClientReadDTO, Client> {

	private static final String QUERY_PARAMETER = "query";

	@Getter(onMethod_ = @Override)
	private final Class<ClientPickListMeta> meta = ClientPickListMeta.class;

	@Override
	protected Specification<Client> getSpecification(BusinessComponent bc) {
		Specification<Client> specification = super.getSpecification(bc);
		String query = bc.getParameters() == null ? null : bc.getParameters().getParameter(QUERY_PARAMETER);
		if (StringUtils.isBlank(query)) {
			return specification;
		}
		Specification<Client> search = (root, cq, cb) -> FuzzyTextSearch.isEnabled()
				? FuzzyTextSearch.contains(cb, root.get(Client_.fullName), query)
				: FullTextSearchExt.likeIgnoreCase(query, cb, root.get(Client_.fullName));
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
