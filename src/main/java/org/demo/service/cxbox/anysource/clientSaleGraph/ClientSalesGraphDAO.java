package org.demo.service.cxbox.anysource.clientSaleGraph;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.cxbox.core.controller.param.QueryParameters;
import org.cxbox.core.crudma.bc.BusinessComponent;
import org.cxbox.core.dao.AnySourceBaseDAO;
import org.cxbox.core.dao.impl.AbstractAnySourceBaseDAO;
import org.cxbox.model.core.entity.BaseEntity;
import org.demo.conf.cxbox.extension.relationGraph.dto.GraphEdgeDTO;
import org.demo.entity.enums.TargetNodeType;
import org.demo.repository.ClientRepository;
import org.demo.repository.ClientSalesGraphRepository;
import org.demo.conf.cxbox.extension.relationGraph.dto.GraphEdgePrj;
import org.demo.conf.cxbox.extension.relationGraph.util.RelationGraphUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ClientSalesGraphDAO extends AbstractAnySourceBaseDAO<GraphEdgeDTO> implements
		AnySourceBaseDAO<GraphEdgeDTO> {

	private static final String COLOR_RED = "#DD0A34";

	private static final Long MAX_SUM = 10000L;

	private final ClientSalesGraphRepository clientSalesGraphRepository;

	private final ClientRepository clientRepository;

	@Override
	public String getId(GraphEdgeDTO entity) {
		return entity.getId();
	}

	@Override
	public void setId(String id, GraphEdgeDTO entity) {
		entity.setId(id);
	}

	@Override
	public GraphEdgeDTO getByIdIgnoringFirstLevelCache(BusinessComponent bc) {
		return getGraphEdgesList(bc).stream()
				.filter(dto -> dto.getId().equals(bc.getId()))
				.findFirst().orElse(null);
	}

	@Override
	public void delete(BusinessComponent bc) {
		throw new UnsupportedOperationException();
	}

	@Override
	public Page<GraphEdgeDTO> getList(BusinessComponent bc, QueryParameters queryParameters) {
		return new PageImpl<>(getGraphEdgesList(bc));
	}

	@Override
	public GraphEdgeDTO update(BusinessComponent bc, GraphEdgeDTO entity) {
		throw new UnsupportedOperationException();
	}

	@Override
	public GraphEdgeDTO create(BusinessComponent bc, GraphEdgeDTO entity) {
		throw new UnsupportedOperationException();
	}

	private List<GraphEdgeDTO> getGraphEdgesList(BusinessComponent bc) {

		String parentIdString = bc.getParentId();
		Long parentId = Long.parseLong(parentIdString.contains("-")
				? parentIdString.substring(0, parentIdString.indexOf('-')) // parentBc = dashboardClientSaleGraph
				: parentIdString);

		Long childId = parentIdString.contains("-")
				? Long.parseLong(parentIdString.substring(parentIdString.indexOf('-') + 1))
				: null;

		var edges = findGraphEdges(parentId);
		RelationGraphUtils.enrichWithRootEdges(edges);
		var nodes = clientRepository.findAllById(edges.stream().map(GraphEdgePrj::targetNodeId).toList())
				.stream()
				.collect(Collectors.toMap(BaseEntity::getId, c -> c));
		var result = new ArrayList<GraphEdgeDTO>();
		for (var edge : edges) {
			result.add(GraphEdgeDTO.builder()
					.from(edge)
					//edge params
					.edgeDescription("Sum, $")
					.edgeValue(edge.value())
					.edgeColor(Optional.ofNullable(edge.value()).map(value -> value > MAX_SUM ? COLOR_RED : null).orElse(null))
					//node params (must be same for all target nodes!)
					.targetNodeExpanded(true)
					.targetNodeName(nodes.get(edge.targetNodeId()).getFullName())
					.targetNodeType(Objects.equals(edge.targetNodeId(), parentId) ? TargetNodeType.MAIN : null)
					.targetNodeDescription(nodes.get(edge.targetNodeId()).getAddress())
					.targetNodeColor(Optional.ofNullable(edge.value()).map(value -> value > MAX_SUM ? COLOR_RED : null)
							.orElse(null))
					.orderByGraph(
							Objects.equals(edge.targetNodeId(), parentId)
							&& Objects.equals(edge.sourceNodeId(), childId)
									? 1 : 0)
					.build()
			);
		}
		result.sort(Comparator.comparing(GraphEdgeDTO::getOrderByGraph).reversed());
		return result;
	}

	/**
	 * Finds all sale edges of the graph the selected client belongs to: all its direct and indirect sellers and buyers.
	 * The graph is walked in Java (not by a recursive SQL), because the recursive SQL syntax is different in
	 * PostgreSQL ({@code WITH RECURSIVE}) and Oracle ({@code WITH ... CYCLE}).
	 */
	private static Long toLong(Object number) {
		// the Java type of a SQL number depends on the database (BigDecimal, BigInteger, Long...)
		return number == null ? null : ((Number) number).longValue();
	}

	private List<GraphEdgePrj> findGraphEdges(long parentId) {
		var allEdges = clientSalesGraphRepository.findAllGraphEdges().stream()
				.map(row -> new GraphEdgePrj(toLong(row[0]), toLong(row[1]), toLong(row[2])))
				.toList();

		// Sale to oneself is a cycle - it does not lead to other clients, so it is not used for walking
		Map<Long, Set<Long>> neighbours = new HashMap<>();
		for (var edge : allEdges) {
			if (edge.sourceNodeId() != null && !edge.sourceNodeId().equals(edge.targetNodeId())) {
				neighbours.computeIfAbsent(edge.sourceNodeId(), id -> new HashSet<>()).add(edge.targetNodeId());
				neighbours.computeIfAbsent(edge.targetNodeId(), id -> new HashSet<>()).add(edge.sourceNodeId());
			}
		}

		Set<Long> graphNodes = new HashSet<>(Set.of(parentId));
		Deque<Long> queue = new ArrayDeque<>(graphNodes);
		while (!queue.isEmpty()) {
			for (var neighbour : neighbours.getOrDefault(queue.poll(), Set.of())) {
				if (graphNodes.add(neighbour)) {
					queue.add(neighbour);
				}
			}
		}

		return allEdges.stream()
				.filter(edge -> graphNodes.contains(edge.sourceNodeId()) && graphNodes.contains(edge.targetNodeId()))
				.collect(Collectors.toCollection(ArrayList::new)); // must be mutable: see RelationGraphUtils.enrichWithRootEdges
	}

}
