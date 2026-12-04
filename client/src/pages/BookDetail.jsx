import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ReadingListButton from '../components/ReadingListButton.jsx'

const API_URL = import.meta.env.VITE_API_URL

export default function BookDetail() {
  const { id } = useParams()
  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBook() {
      setLoading(true)
      setError(null)
      setBook(null)
      try {
        const res = await fetch(`${API_URL}/books/${id}`, {
          signal: controller.signal,
        })
        if (res.status === 404) throw new Error('This book could not be found.')
        if (!res.ok) throw new Error(`Request failed (${res.status})`)
        setBook(await res.json())
      } catch (err) {
        if (err.name === 'AbortError') return
        setError(err.message || 'Something went wrong')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadBook()
    return () => controller.abort()
  }, [id])

  return (
    <main className="page">
      <Link to="/" className="back-link">
        ← Back to catalog
      </Link>

      {loading && <p className="status">Loading book…</p>}

      {error && (
        <p className="status status--error" role="alert">
          {error}
        </p>
      )}

      {book && (
        <article className="book-detail">
          <span className="book-card__genre">{book.genre?.name}</span>
          <h1>{book.title}</h1>
          <p className="book-detail__author">by {book.author}</p>

          <dl className="book-detail__info">
            <div>
              <dt>ISBN</dt>
              <dd>{book.isbn}</dd>
            </div>
            <div>
              <dt>Published</dt>
              <dd>{book.publishedYear}</dd>
            </div>
            <div>
              <dt>Copies</dt>
              <dd>{book.totalCopies}</dd>
            </div>
            <div>
              <dt>Genre</dt>
              <dd>{book.genre?.name}</dd>
            </div>
          </dl>

          <ReadingListButton book={book} />
        </article>
      )}
    </main>
  )
}