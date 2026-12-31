import { processLab, buffer, mail } from './process'
import { cpu } from './cpu'
import { banker } from './banker'
import { address, fit, page } from './memory'
import { disk, file } from './storage'
import { run, type Scenario, type LabId, type Lab } from './core'
export const labs: Record<LabId, Lab> = {
  process: processLab,
  buffer,
  mail,
  cpu,
  banker,
  fit,
  address,
  page,
  disk,
  file,
}
export const simulate = (scenario: Scenario) => run(labs[scenario.lab], scenario.params)
export * from './core'
