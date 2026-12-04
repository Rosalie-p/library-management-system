import { useReadingList } from '../context/ReadingListContext.jsx'

export default function ReadingListButton({ book }) {
  const { isInList, addBook, removeBook } = useReadingList()
  const saved = isInList(book.id)

  return (
    <button
      type="button"
      className={saved ? 'btn btn--secondary' : 'btn'}
      onClick={() => (saved ? removeBook(book.id) : addBook(book))}
    >
      {saved ? 'Remove from list' : 'Add to reading list'}
    </button>
  )
}