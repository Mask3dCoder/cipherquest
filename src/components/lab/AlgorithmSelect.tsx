import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ALGORITHMS, type AlgorithmId } from '@/lib/crypto'

interface AlgorithmSelectProps {
  id: string
  value: AlgorithmId
  onValueChange: (value: AlgorithmId) => void
}

const GROUPED_ALGORITHMS = {
  modern: ALGORITHMS.filter((a) => a.group === 'modern'),
  classical: ALGORITHMS.filter((a) => a.group === 'classical'),
  encoding: ALGORITHMS.filter((a) => a.group === 'encoding'),
}

export function AlgorithmSelect({ id, value, onValueChange }: AlgorithmSelectProps) {
  return (
    <Select value={value} onValueChange={(v) => onValueChange(v as AlgorithmId)}>
      <SelectTrigger id={id} className="h-8 w-[210px] bg-background text-[13px] font-medium">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Modern encryption</SelectLabel>
          {GROUPED_ALGORITHMS.modern.map((alg) => (
            <SelectItem key={alg.id} value={alg.id}>
              {alg.name}
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectGroup>
          <SelectLabel>Classical ciphers</SelectLabel>
          {GROUPED_ALGORITHMS.classical.map((alg) => (
            <SelectItem key={alg.id} value={alg.id}>
              {alg.name}
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectGroup>
          <SelectLabel>Encodings (not encryption)</SelectLabel>
          {GROUPED_ALGORITHMS.encoding.map((alg) => (
            <SelectItem key={alg.id} value={alg.id}>
              {alg.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
