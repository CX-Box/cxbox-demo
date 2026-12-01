package org.demo.controller;

import lombok.Getter;
import org.cxbox.api.data.BcIdentifier;
import org.cxbox.core.crudma.bc.EnumBcIdentifier;
import org.cxbox.core.crudma.bc.impl.AbstractEnumBcSupplier;
import org.cxbox.core.crudma.bc.impl.BcDescription;
import org.demo.conf.cxbox.customization.responsibilitiesAction.service.ResponsibilitiesActionAdminService;
import org.demo.conf.cxbox.extension.jobRunr.service.state.JobStatsService;
import org.demo.service.cxbox.inner.DeptPickService;
import org.demo.service.cxbox.inner.OrgStructureReadService;
import org.demo.service.cxbox.inner.OrgStructureWriteService;
import org.demo.service.cxbox.inner.UserPickService;
import org.demo.service.cxbox.anysource.clientsalestats.ClientSalesStatsService;
import org.demo.service.cxbox.anysource.clientstats.ClientStatsService;
import org.demo.conf.cxbox.extension.jobRunr.service.job.JobAdminService;
import org.demo.service.cxbox.anysource.clientstatsline.ClientSaleLineStatsService;
import org.demo.service.cxbox.anysource.dadatacompany.CompanyService;
import org.demo.service.cxbox.anysource.clientSaleGraph.ClientSalesGraphService;
import org.demo.service.cxbox.anysource.sale.SaleClientService;
import org.demo.service.cxbox.anysource.saleseller.SaleClientSellerStatsService;
import org.demo.service.cxbox.inner.calendar.CalendarYearMeetingService;
import org.demo.service.cxbox.anysource.meetingsstats.MeetingStatsService;
import org.demo.service.cxbox.anysource.lov.LovReadService;
import org.demo.service.cxbox.anysource.saledualstats.SaleStatsProductDualService;
import org.demo.service.cxbox.anysource.saleproductstats.SaleStatsProductService;
import org.demo.service.cxbox.inner.CalendarService;
import org.demo.service.cxbox.inner.ClientContactService;
import org.demo.service.cxbox.inner.ClientPickListService;
import org.demo.service.cxbox.inner.ClientReadWriteService;
import org.demo.service.cxbox.inner.ClientSuggestionService;
import org.demo.service.cxbox.inner.ContactMultivalueService;
import org.demo.service.cxbox.inner.ContactPickListService;
import org.demo.service.cxbox.inner.DashboardClientActivitiesService;
import org.demo.service.cxbox.inner.DashboardFilterService;
import org.demo.conf.cxbox.customization.dictionary.service.DictionaryAdminService;
import org.demo.conf.cxbox.customization.dictionary.service.DictionaryTypeAdminService;
import org.demo.service.cxbox.inner.MeetingDocumentsWriteService;
import org.demo.service.cxbox.inner.MeetingReadService;
import org.demo.service.cxbox.inner.MeetingWriteService;
import org.demo.conf.cxbox.customization.responsibilities.service.ResponsibilitiesAdminService;

import org.demo.service.cxbox.inner.SaleReadService;
import org.demo.service.cxbox.inner.SaleWriteService;
import org.demo.conf.cxbox.customization.responsibilitiesAction.service.ActionSuggestionAdminService;
import org.springframework.stereotype.Component;

/**
 * This is actually an analog of a usual @RestController.
 * When you add enum, you just add rest endpoints, that cxbox UI can call.
 * We could actually make a usual @RestController and make it Generic,
 * but current enum approach shows, that it is less error-prone in huge enterprise projects
 * (because single line in this enum creates >5 rest endpoints)
 */
@SuppressWarnings({"java:S115", "java:S1144"})
@Getter
public enum CxboxRestController implements EnumBcIdentifier {

	// @formatter:off
	//application
	clientStats(ClientStatsService.class),
	client(ClientReadWriteService.class),
	clientSuggestion(ClientSuggestionService.class),
		contact(client, ClientContactService.class),
	clientEdit(ClientReadWriteService.class),
		clientSaleGraph(clientEdit, ClientSalesGraphService.class),
			saleClient(clientSaleGraph, SaleClientService.class),
	contactEdit(clientEdit, ClientContactService.class),
		contactEditAssoc(clientEdit, ClientContactService.class),
		companySuggestionPickList(clientEdit, CompanyService.class),
			meeting(MeetingReadService.class),
			meetingDocumentEdit(meeting, MeetingDocumentsWriteService.class),
	meetingStats(MeetingStatsService.class),

	meetingEdit(meetingStats,MeetingWriteService.class),
		contactAssocListPopup(meetingEdit, ContactMultivalueService.class),
		responsiblePickTreePopup(meetingEdit, OrgStructureReadService.class),
		clientPickListPopup(meetingEdit, ClientPickListService.class),
		contactPickListPopup(meetingEdit, ContactPickListService.class),


	sale(SaleReadService.class),
	saleEdit(SaleWriteService.class),
		clientSalePickListPopup(saleEdit, ClientPickListService.class),
	dashboardFilter(DashboardFilterService.class),
		dashboardClientActivities(dashboardFilter, DashboardClientActivitiesService.class),
		clientStatsPie(dashboardFilter, ClientSalesStatsService.class),
		saleStatsProduct(dashboardFilter, SaleStatsProductService.class),
		saleStatsProductDual(dashboardFilter,SaleStatsProductDualService.class),
		dashboardClientStats(dashboardFilter, ClientStatsService.class),
		dashboardClient(dashboardFilter,SaleClientSellerStatsService.class),
			dashboardClientSaleGraph(dashboardClient,ClientSalesGraphService.class),
				dashboardSaleClient(dashboardClientSaleGraph, SaleClientService.class),
		dashboardClientSaleLine(dashboardFilter, ClientSaleLineStatsService.class),

	//core administration
	dictionary(DictionaryAdminService.class),
		dictionaryType(dictionary, DictionaryTypeAdminService.class),
	responsibilities(ResponsibilitiesAdminService.class),
	responsibilitiesAction(ResponsibilitiesActionAdminService.class),
		responsibilitiesActionSuggestion(responsibilitiesAction, ActionSuggestionAdminService.class),

	//application administration
	jobsStats(JobStatsService.class),
		scheduledJobs(jobsStats, JobAdminService.class),
		enqueuedJobs(jobsStats, JobAdminService.class),
		processingJobs(jobsStats, JobAdminService.class),
		succeededJobs(jobsStats, JobAdminService.class),
		failedJobs(jobsStats, JobAdminService.class),
		deletedJobs(jobsStats, JobAdminService.class),
	lovExternal(LovReadService.class),

	orgStructure(OrgStructureWriteService.class),
		orgStructurePickTreePopup(orgStructure, OrgStructureReadService.class),
		deptPickListPopup(orgStructure, DeptPickService.class),
		userPickListPopup(orgStructure, UserPickService.class),

	calendarList(CalendarService.class),
	calendarYearList(CalendarYearMeetingService.class),
		calendarYearMeeting(calendarYearList, MeetingWriteService.class),
			clientCalendarPickListPopup(calendarYearMeeting, ClientPickListService.class),
			contactCalendarPickListPopup(calendarYearMeeting, ContactPickListService.class)
	;


	// @formatter:on

	public static final EnumBcIdentifier.Holder<CxboxRestController> Holder = new Holder<>(CxboxRestController.class);

	private final BcDescription bcDescription;

	CxboxRestController(String parentName, Class<?> serviceClass, boolean refresh) {
		this.bcDescription = buildDescription(parentName, serviceClass, refresh);
	}

	CxboxRestController(BcIdentifier parent, Class<?> serviceClass, boolean refresh) {
		this(parent == null ? null : parent.getName(), serviceClass, refresh);
	}

	CxboxRestController(BcIdentifier parent, Class<?> serviceClass) {
		this(parent, serviceClass, false);
	}


	CxboxRestController(Class<?> serviceClass) {
		this((String) null, serviceClass, false);
	}

	@Component
	public static class BcSupplier extends AbstractEnumBcSupplier<CxboxRestController> {

		public BcSupplier() {
			super(CxboxRestController.Holder);
		}

	}

}
