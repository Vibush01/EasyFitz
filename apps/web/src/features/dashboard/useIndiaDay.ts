import { useEffect, useState } from 'react'
import { indiaMinute } from '../nutrition/LogForm'

const currentDay = () => indiaMinute().slice(0, 10)

export function useIndiaDay() {
  const [day, setDay] = useState(currentDay)
  useEffect(() => {
    const tomorrow = Date.parse(day + 'T00:00:00+05:30') + 86_400_000
    const timer = window.setTimeout(() => setDay(currentDay()), Math.max(1, tomorrow - Date.now()))
    return () => clearTimeout(timer)
  }, [day])
  return day
}
