import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'

export default function ReadingListPage() {
  const { books, count, removeBook, clearList } = useReadingList()

  return (
    <main className="page">
      <h1>My Reading List</h1>

      {count === 0 ? (
        <p className="status">
          Your reading list is empty. <Link to="/">Browse the catalog</Link> to
          add some books.
        </p>
      ) : (
        <>
          <div className="list-header">
            <p>
              {count} {count === 1 ? 'book' : 'books'}
            </p>
            <button type="button" className="btn btn--secondary" onClick={clearList}>
              Clear list
            </button>
          </div>

          <ul className="reading-list">
            {books.map((book) => (
              <li key={book.id} className="reading-list__item">
                <div>
                  <Link to={`/books/${book.id}`} className="reading-list__title">
                    {book.title}
                  </Link>
                  <p className="book-card__author">
                    {book.author}
                    {book.genre ? ` · ${book.genre}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => removeBook(book.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}