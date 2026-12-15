package org.demo.repository;

import java.util.List;
import org.demo.entity.Client;
import org.demo.conf.cxbox.extension.relationGraph.dto.GraphEdgePrj;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.ListPagingAndSortingRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClientSalesGraphRepository extends ListPagingAndSortingRepository<Client, Long> {

	/**
	 * Returns all sales between clients grouped by seller and buyer with the total sum.
	 * <p>
	 * Plain SQL without recursion: the same query works on PostgreSQL and Oracle
	 * (recursive CTE syntax differs: {@code WITH RECURSIVE} in PostgreSQL, {@code WITH} + {@code CYCLE} in Oracle).
	 * The graph around the selected client is built from these edges in Java, see
	 * {@code ClientSalesGraphDAO}.
	 */
	@Query(nativeQuery = true, value = """
			SELECT
				CAST(s.client_seller_id AS NUMERIC(19,0)) AS sourceNodeId,
				CAST(s.client_id AS NUMERIC(19,0))        AS targetNodeId,
				CAST(SUM(s.sum) AS NUMERIC(19,0))         AS value
			FROM sale s
			WHERE s.client_seller_id IS NOT NULL
				AND s.client_id IS NOT NULL
			GROUP BY s.client_seller_id, s.client_id
			""")
	List<GraphEdgePrj> findAllGraphEdges();
}
