interface ErrorNoticeProps {
  message: string
}

/** Shows an error message, or nothing when the message is empty. */
export function ErrorNotice({ message }: ErrorNoticeProps) {
  if (!message) {
    return null
  }

  return (
    <p role="alert" className="font-semibold text-berry-dark">
      {message}
    </p>
  )
}
