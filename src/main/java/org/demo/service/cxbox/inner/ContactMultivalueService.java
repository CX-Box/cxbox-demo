package org.demo.service.cxbox.inner;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.cxbox.core.crudma.bc.BusinessComponent;
import org.cxbox.core.crudma.impl.VersionAwareResponseService;
import org.cxbox.core.dto.rowmeta.ActionResultDTO;
import org.cxbox.core.dto.rowmeta.CreateResult;
import org.cxbox.core.service.action.Actions;
import org.demo.dto.cxbox.inner.ContactMultivalueDTO;
import org.demo.dto.cxbox.inner.ContactMultivalueDTO_;
import org.demo.entity.Contact;
import org.demo.repository.ContactRepository;
import org.springframework.stereotype.Service;

// TODO CXBOX-1482 TEMP: editing of fullName (doUpdateEntity, getActions) is for the local check only. Remove before merge
@SuppressWarnings("java:S1170")
@Service
@RequiredArgsConstructor
public class ContactMultivalueService extends VersionAwareResponseService<ContactMultivalueDTO, Contact> {

	private final ContactRepository contactRepository;

	@Getter(onMethod_ = @Override)
	private final Class<ContactMultivalueMeta> meta = ContactMultivalueMeta.class;

	@Override
	protected CreateResult<ContactMultivalueDTO> doCreateEntity(org.demo.entity.Contact entity, BusinessComponent bc) {
		return null;
	}

	@Override
	protected ActionResultDTO<ContactMultivalueDTO> doUpdateEntity(org.demo.entity.Contact entity,
			ContactMultivalueDTO data, BusinessComponent bc) {
		setIfChanged(data, ContactMultivalueDTO_.fullName, entity::setFullName);
		contactRepository.save(entity);
		return new ActionResultDTO<>(entityToDto(bc, entity));
	}

	@Override
	public Actions<ContactMultivalueDTO> getActions() {
		return Actions.<ContactMultivalueDTO>builder()
				.save(sv -> sv.text("Save"))
				.build();
	}

}
