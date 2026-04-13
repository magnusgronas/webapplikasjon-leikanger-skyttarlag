
import { Textarea } from "@/components/ui/textarea";

export default function Main() {

    return (
        <div className="h-full flex flex-col gap-4 p-3">
            <p className="w-full h-10">
                Loggbok
            </p>
            <Textarea className="w-full h-full flex-1 bg-white"
                      //make the textarea look like a notebook
                      style={{
                          backgroundImage: "repeating-linear-gradient(transparent, transparent 31px, #e5e7eb 31px, #e5e7eb 32px)",
                          lineHeight: "32px",
                          paddingTop: "8px",
                      }}
            />
        </div>
    )
}