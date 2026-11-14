import { useState } from "react";
import { Plus } from "lucide-react"
import CreateUserPopup from "../popups/CreateUserPopup";

export default function UsersPage() {
    const [isCreateUserOpen, setIsCreateUserOpen ] = useState(false);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <CreateUserPopup open={isCreateUserOpen} onClose={() => setIsCreateUserOpen(false)} />
                    <h1 className="text-2xl font-semibold">Users</h1>
                    <p className="text-sm text-muted-foreground"> Manage clinic staff account</p>
                </div>

                <button type="button" onClick={() => setIsCreateUserOpen(true)} className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
                <Plus size={18}/>Add User </button>
            </div>
        </div>
    )
}