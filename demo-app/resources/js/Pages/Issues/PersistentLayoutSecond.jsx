import IssueLayout from '../../Components/IssueLayout'

export default function PersistentLayoutSecond() {
    return <p data-testid="page-name">Second page</p>
}

PersistentLayoutSecond.layout = (page) => <IssueLayout>{page}</IssueLayout>
