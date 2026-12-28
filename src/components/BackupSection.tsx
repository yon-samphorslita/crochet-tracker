import { type ChangeEvent, useRef, useState } from 'react'
import { createBackup, restoreBackup, type RestoreResult } from '../db/backup'
import { BackupError } from '../lib/backupFile'
import { requestPersistentStorage } from '../lib/storage'
import { Button } from './Button'
import { ErrorNotice } from './ErrorNotice'

// Some browsers read the file a moment after the click, so the link must live on for a while.
const DOWNLOAD_LINK_LIFETIME_MS = 60_000

interface BackupSectionProps {
  hasProjects: boolean
}

export function BackupSection({ hasProjects }: BackupSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleExport() {
    setIsBusy(true)
    setStatusMessage('Preparing backup…')
    setErrorMessage('')

    try {
      downloadFile(await createBackup(), getBackupFileName())
      setStatusMessage('Backup ready. Keep the file somewhere safe, such as your cloud drive.')
    } catch (error) {
      console.error('Could not create the backup', error)
      setStatusMessage('')
      setErrorMessage('The backup couldn’t be made. Try again.')
    }

    setIsBusy(false)
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) {
      return
    }

    setIsBusy(true)
    setStatusMessage('Restoring backup…')
    setErrorMessage('')

    try {
      setStatusMessage(getRestoreText(await restoreBackup(file)))
      requestPersistentStorage()
    } catch (error) {
      setStatusMessage('')

      if (error instanceof BackupError) {
        setErrorMessage(error.message)
      } else {
        console.error('Could not restore the backup', error)
        setErrorMessage('The backup couldn’t be restored. Check that your phone has free space, then try again.')
      }
    }

    // Clearing the input lets the user pick the same file again.
    input.value = ''
    setIsBusy(false)
  }

  return (
    <section className="mt-10 border-t border-line pt-6">
      <h2 className="mb-2 text-xl">Backup</h2>
      <p className="mb-4 text-muted">
        Your projects are only on this phone. Save a backup file to keep a copy or move to another phone.
      </p>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={handleFileChange}
      />

      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={isBusy || !hasProjects} onClick={handleExport}>
          Save backup
        </Button>
        <Button variant="secondary" disabled={isBusy} onClick={() => fileInputRef.current?.click()}>
          Restore backup
        </Button>
      </div>

      <div className="mt-3">
        <p role="status" className="text-muted">
          {statusMessage}
        </p>
        <ErrorNotice message={errorMessage} />
      </div>
    </section>
  )
}

function getRestoreText({ restoredCount, skippedCount }: RestoreResult): string {
  const restoredText = `Projects restored: ${restoredCount}.`

  if (skippedCount === 0) {
    return restoredText
  }

  return `${restoredText} Already up to date on this phone: ${skippedCount}.`
}

function getBackupFileName(): string {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `crochet-backup-${year}-${month}-${day}.json`
}

function downloadFile(file: Blob, fileName: string) {
  const fileUrl = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = fileUrl
  link.download = fileName
  link.click()

  setTimeout(() => URL.revokeObjectURL(fileUrl), DOWNLOAD_LINK_LIFETIME_MS)
}
