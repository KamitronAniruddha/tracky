
import { GroupList } from "@/components/group-list";

export default function MessagesPage() {
    return (
        <div className="flex flex-col gap-6">
             <div>
                <h1 className="text-3xl font-bold tracking-tight">Group Messages</h1>
                <p className="text-muted-foreground">Your group conversations.</p>
            </div>
            <GroupList />
        </div>
    );
}
