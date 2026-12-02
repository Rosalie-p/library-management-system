import { useEffect, useState } from 'react'
import BookGrid from '../components/BookGrid.jsx'
import SearchBar from '../components/SearchBar.jsx'

const API_URL = import.meta.env.VITE_API_URL

export default function HomePage() {
  // shared filter state: both controls write to it, BookGrid reads from it
  const [search, setSearch] = useState('')
  const [genreId, setGenreId] = useState('')
  const [genres, setGenres] = useState([])

  useEffect(() => {
    const controller = new AbortController()

    async function loadGenres() {
      try {
        const res = await fetch(`${API_URL}/genres`, { signal: controller.signal })
        if (!res.ok) throw new Error(`Request failed (${res.status})`)
        setGenres(await res.json())
      } catch (err) {
        // the filter just stays empty; BookGrid shows its own error state
        if (err.name !== 'AbortError') console.error('Could not load genres', err)
      }
    }

    loadGenres()
    return () => controller.abort()
  }, [])

  return (
    <main className="page">
      <h1>Library Catalog</h1>

      <div className="filters">
        <SearchBar onSearch={setSearch} />
        <select
          className="genre-filter"
          aria-label="Filter by genre"
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
        >
          <option value="">All genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <BookGrid genreId={genreId} search={search} />
    </main>
  )
}