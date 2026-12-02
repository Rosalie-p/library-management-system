import { useEffect, useState } from 'react'

export default function SearchBar({ onSearch, delay = 400 }) {
  const [value, setValue] = useState('')

  useEffect(() => {
    // wait until the user stops typing, then report the value
    const timer = setTimeout(() => {
      onSearch(value.trim())
    }, delay)

    // cleanup: cancel the pending timer if the user types again
    return () => clearTimeout(timer)
  }, [value, delay, onSearch])

  return (
    <input
      type="search"
      className="search-bar"
      placeholder="Search by title or author…"
      aria-label="Search books by title or author"
      value={value}
      onChange={(e) => setValue(e.target.value)}
    />
  )
}