import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'

const STORAGE_KEY = 'readingList'

const ReadingListContext = createContext(null)

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      // ignore duplicates
      if (state.some((b) => b.id === action.payload.id)) return state
      return [...state, action.payload]
    case 'REMOVE_BOOK':
      return state.filter((b) => b.id !== action.payload)
    case 'CLEAR_LIST':
      return []
    default:
      return state
  }
}

// restore the saved list; fall back to an empty list if nothing valid is stored
function loadList() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    const parsed = saved ? JSON.parse(saved) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function ReadingListProvider({ children }) {
  const [books, dispatch] = useReducer(reducer, [], loadList)

  // persist every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(books))
    } catch {
      // storage blocked or full: the list still works for this session
    }
  }, [books])

  const value = useMemo(
    () => ({
      books,
      count: books.length,
      isInList: (id) => books.some((b) => b.id === id),
      addBook: (book) =>
        dispatch({
          type: 'ADD_BOOK',
          payload: {
            id: book.id,
            title: book.title,
            author: book.author,
            genre: book.genre?.name ?? '',
          },
        }),
      removeBook: (id) => dispatch({ type: 'REMOVE_BOOK', payload: id }),
      clearList: () => dispatch({ type: 'CLEAR_LIST' }),
    }),
    [books],
  )

  return (
    <ReadingListContext.Provider value={value}>
      {children}
    </ReadingListContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReadingList() {
  const ctx = useContext(ReadingListContext)
  if (!ctx) {
    throw new Error('useReadingList must be used inside <ReadingListProvider>')
  }
  return ctx
}