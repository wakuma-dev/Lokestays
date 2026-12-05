import { useCallback, useEffect, useState } from "react";
import type { DocumentData, QueryDocumentSnapshot } from "firebase/firestore";

interface DestinationPaginationState {
currentPage: number;
cursors: Map<number, QueryDocumentSnapshot<DocumentData>>;
}

interface UseDestinationPaginationReturn {
currentPage: number;
cursor: QueryDocumentSnapshot<DocumentData> | null;
goToNextPage: (lastDocument: QueryDocumentSnapshot<DocumentData> | null, hasMore: boolean) => void;
goToPreviousPage: () => void;
goToPage: (page: number) => void;
}


export function useDestinationPagination(destination: string): UseDestinationPaginationReturn {
const normalizedDestination = destination.trim();
const [state, setState] = useState<DestinationPaginationState>({
currentPage: 1,
cursors: new Map(),
});

useEffect(() => {
setState({
currentPage: 1,
cursors: new Map(),
});
}, [normalizedDestination]);

const cursor = state.cursors.get(state.currentPage) ?? null;
const goToNextPage = useCallback((lastDocument: QueryDocumentSnapshot<DocumentData> | null,hasMore: boolean,) => {
if (!lastDocument || !hasMore) return;

  setState((previous) => {
    const nextPage = previous.currentPage + 1;
    const cursors = new Map(previous.cursors);
    cursors.set(nextPage, lastDocument);

    return {
      currentPage: nextPage,
      cursors,
    };
  });
},
[],

);

const goToPreviousPage = useCallback(() => {
setState((previous) => ({
...previous,
currentPage: Math.max(1, previous.currentPage - 1),
}));
}, []);

const goToPage = useCallback((page: number) => {
if (!Number.isInteger(page) || page < 1) return;

setState((previous) => {
  if (page > previous.cursors.size + 1) {
    return previous;
  }

  return {
    ...previous,
    currentPage: page,
  };
});

}, []);

return {
currentPage: state.currentPage,
cursor,
goToNextPage,
goToPreviousPage,
goToPage,
};
}