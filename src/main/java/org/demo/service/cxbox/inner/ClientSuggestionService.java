package org.demo.service.cxbox.inner;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.cxbox.core.crudma.bc.BusinessComponent;
import org.cxbox.core.crudma.impl.VersionAwareResponseService;
import org.cxbox.core.dto.rowmeta.ActionResultDTO;
import org.cxbox.core.dto.rowmeta.CreateResult;
import org.demo.dto.cxbox.inner.ClientReadDTO;
import org.demo.entity.Client;
import org.springframework.stereotype.Service;

/**
 * CXBOX-1456 (v3): DB-backed data source for a {@code suggestionPickList} field. There is no search code here at all:
 * the core applies the fuzzy search of the {@code query} parameter to the DTO fields marked with
 * {@link org.cxbox.core.util.filter.FuzzySearch} ({@code ClientAbstractDTO.fullName}), when the flag
 * {@code cxbox.search.fuzzy} is on.
 */
@SuppressWarnings({"java:S3252", "java:S1186", "java:S1170"})
@Service
@RequiredArgsConstructor
public class ClientSuggestionService extends VersionAwareResponseService<ClientReadDTO, Client> {

	@Getter(onMethod_ = @Override)
	private final Class<ClientPickListMeta> meta = ClientPickListMeta.class;

	@Override
	protected CreateResult<ClientReadDTO> doCreateEntity(Client entity, BusinessComponent bc) {
		return null;
	}

	@Override
	protected ActionResultDTO<ClientReadDTO> doUpdateEntity(Client entity, ClientReadDTO data, BusinessComponent bc) {
		return null;
	}

}
