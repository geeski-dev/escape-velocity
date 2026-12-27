import type { BackLinkProps } from './BackLink'
import { Screen } from './Screen'

/** What a URL the app doesn't know shows. It never repeats the URL. */
export function NotFound({ back }: { back: BackLinkProps }) {
  return (
    <Screen title="Not found" back={back}>
      <p className="py-1">There is nothing at this address.</p>
    </Screen>
  )
}
