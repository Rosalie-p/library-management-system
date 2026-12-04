import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useReadingList } from '../context/ReadingListContext.jsx'

export default function Navbar() {
  const { count } = useReadingList()
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="navbar">
      <Link to="/" className="navbar__brand">
        Library
      </Link>

      <nav className="navbar__links">
        <NavLink to="/" end>
          Catalog
        </NavLink>
        <NavLink to="/reading-list">
          Reading list{' '}
          <span className="badge" aria-label={`${count} books in reading list`}>
            {count}
          </span>
        </NavLink>
        <NavLink to="/book-space">Book a space</NavLink>

        {isAuthenticated ? (
          <>
            <span className="navbar__user">{user?.email}</span>
            <button type="button" className="btn btn--secondary btn--small" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </nav>
    </header>
  )
}