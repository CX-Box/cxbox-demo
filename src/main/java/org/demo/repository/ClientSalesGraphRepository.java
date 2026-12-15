package org.demo.repository;

import java.util.List;
import org.demo.entity.Client;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.ListPagingAndSortingRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClientSalesGraphRepository extends ListPagingAndSortingRepository<Client, Long> {

	/**
	 * Returns all sales between clients grouped by seller and buyer with the total sum: rows of
	 * {@code [sellerId, buyerId, sum]}. The numbers are returned as is ({@code Number}: the Java type depends on the
	 * database - e.g. {@code BigDecimal} in PostgreSQL), they are converted to {@code Long} in {@code ClientSalesGraphDAO}.
	 * <p>
	 * Plain SQL without recursion: the same query works on PostgreSQL and Oracle
	 * (recursive CTE syntax differs: {@code WITH RECURSIVE} in PostgreSQL, {@code WITH} + {@code CYCLE} in Oracle).
	 * The graph around the selected client is built from these edges in Java, see
	 * {@code ClientSalesGraphDAO}.
	 */
	@Query(nativeQuery = true, value = """
			SELECT
				s.client_seller_id AS sourceNodeId,
				s.client_id        AS targetNodeId,
				SUM(s.sum)         AS value
			FROM sale s
			WHERE s.client_seller_id IS NOT NULL
				AND s.client_id IS NOT NULL
			GROUP BY s.client_seller_id, s.client_id
			""")
	List<Object[]> findAllGraphEdges();
}
