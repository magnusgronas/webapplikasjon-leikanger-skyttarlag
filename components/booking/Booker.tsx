import { BookerEmbed } from "@calcom/atoms";

interface BookerProps {
    calUsername: string
    calEventSlug: string
    userId: string
}

export default function Booker(props: BookerProps) {
    return (
        <BookerEmbed username={props.calUsername} eventSlug={props.calEventSlug}>
        </BookerEmbed>
    )
}
