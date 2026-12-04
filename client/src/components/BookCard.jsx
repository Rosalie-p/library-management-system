import { Link } from 'react-router-dom'
import ReadingListButton from './ReadingListButton.jsx'

export default function BookCard({ book }) {
  return (
    <article className="book-card">
      <span className="book-card__genre">{book.genre?.name}</span>
      <h3 className="book-card__title">
        <Link to={`/books/${book.id}`}>{book.title}</Link>
      </h3>
      <p className="book-card__author">{book.author}</p>
      <p className="book-card__meta">
        {book.publishedYear} · {book.totalCopies}{' '}
        {book.totalCopies === 1 ? 'copy' : 'copies'}
      </p>
      <ReadingListButton book={book} />
    </article>
  )
}